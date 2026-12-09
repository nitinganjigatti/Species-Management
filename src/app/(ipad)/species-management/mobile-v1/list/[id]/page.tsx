'use client'

import IpadShell from 'src/views/pages/species-management/mobile1/shell/IpadShell'
import IpadDetailContainer from 'src/components/species-management/mobile1/DetailContainer'

const IpadSpeciesDetailPage = () => (
  <IpadShell active='species' backHref='/species-management/mobile-v1/list/' backLabel='Species'>
    <IpadDetailContainer />
  </IpadShell>
)

export default IpadSpeciesDetailPage

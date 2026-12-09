'use client'

import IpadShell from 'src/views/pages/species-management/mobile1/shell/IpadShell'
import IpadListingContainer from 'src/components/species-management/mobile1/ListingContainer'

const IpadSpeciesListPage = () => (
  <IpadShell active='species' backHref='/species-management/mobile-v1/dashboard' title='Species List'>
    <IpadListingContainer />
  </IpadShell>
)

export default IpadSpeciesListPage

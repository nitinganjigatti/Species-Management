'use client'

import IpadShell from 'src/views/pages/species-management/mobile1/shell/IpadShell'
import IpadListingContainer from 'src/components/species-management/mobile1/ListingContainer'

const IpadSpeciesListPage = () => (
  <IpadShell active='species'>
    <IpadListingContainer />
  </IpadShell>
)

export default IpadSpeciesListPage
